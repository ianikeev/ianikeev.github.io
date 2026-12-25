#!/usr/bin/env perl

use strict;
use warnings;

my $font_block   = $ENV{FONTBLOCK} // '';
my $paper        = $ENV{PAPER} // 'a4paper';
my $index_compact = ($ENV{INDEX_COMPACT} // '1') ne '0';

my %index_titles = (
    cp => 'Concept Index',
    fn => 'Function Index',
    vr => 'Variable Index',
    ky => 'Key Index',
    tp => 'Type Index',
    pg => 'Program Index',
);

my ($done, $in_multitable, $in_tabularx) = (0, 0, 0);
my ($in_texttt, $texttt_depth) = (0, 0);

sub fix_multitable {
    my ($line) = @_;

    my $newline = $line =~ s/(\r?\n)\z// ? $1 : '';
    my $prefix = '\\begin{tabular}{';

    return $line . $newline unless index($line, $prefix) == 0;

    my $rest = substr($line, length($prefix));
    my @widths;

    while ($rest =~ s/\Am\{([^}]*)\}//) {
        push @widths, $1;
        $rest =~ s/\A //;
    }

    return $line . $newline
        if @widths < 2 || $rest !~ s/\A\}//;

    my $count = scalar @widths;
    my $columns = join ' ',
        map {
        'm{\\dimexpr ' . $_ .
               ' - 2\\tabcolsep + 2\\tabcolsep/' . $count . '\\relax}'
    } @widths;

    return '\\noindent\\begin{tabular}{@{}' .
                                           $columns . '@{}}' . $rest . $newline;
}

sub style_header_row {
    my ($line) = @_;

    my $newline = $line =~ s/(\r?\n)\z// ? $1 : '';
    $line =~ s/\\\\\s*\z//;

    my @cells = split /(?<!\\)&/, $line, -1;

    for (@cells) {
        s/\A\s+//;
        s/\s+\z//;
        $_ = '\\NioriHeaderCell{' . $_ . '}';
    }

    return '\\rowcolor{NioriTableHeaderBg}' .
        join(' & ', @cells) . '\\\\' . $newline;
}

sub break_long_identifier {
    my ($line) = @_;

    my $newline = $line =~ s/(\r?\n)\z// ? $1 : '';
    my @chars = split //, $line;
    my $out = '';
    my $i = 0;
    my $length = scalar @chars;

    while ($i < $length) {
        if (!$in_texttt) {
            if (join('', @chars[$i .. ($i + 7 < $length - 1 ? $i + 7 : $length - 1)]) eq '\\texttt{') {
                $out .= '\\texttt{';
                $in_texttt = 1;
                $texttt_depth = 1;
                $i += 8;
            } else {
                $out .= $chars[$i++];
            }
            next;
        }

        my $char = $chars[$i];
        $out .= $char;

        if ($char eq '\\') {
            $i++;

            if ($i < $length) {
                if ($chars[$i] =~ /[A-Za-z]/) {
                    while ($i < $length && $chars[$i] =~ /[A-Za-z]/) {
                        $out .= $chars[$i++];
                    }
                } else {
                    $out .= $chars[$i++];
                }
            }
            next;
        }

        if ($char eq '{') {
            $texttt_depth++;
        } elsif ($char eq '}') {
            $texttt_depth--;
            $in_texttt = 0 if $texttt_depth == 0;
        } elsif ($in_texttt && $char =~ /[-\/,| \t]/) {
            my $next = join('', @chars[$i + 1 .. ($i + 11 < $length - 1 ? $i + 11 : $length - 1)]);
            $out .= '\\allowbreak{}' unless $next =~ /\A\\allowbreak/;
        }

        $i++;
    }

    if ($in_texttt && length($line)) {
        my $last = substr($line, -1);
        $out .= '\\allowbreak{}'
            unless $last =~ /[-\/,| \t]/;
    }

    return $out . $newline;
}

while (my $line = <>) {
    if (!$done && $line =~ /^\\documentclass/) {
        if ($paper ne 'letterpaper' &&
            $line =~ /\\documentclass(?:\[[^\]]*\])?\{([A-Za-z]+)\}/) {
            my $class = $1;
            $line = "\\documentclass[$paper]{$class}\n";
        }

        print $line, $font_block, "\n";
        $done = 1;
        next;
    }

    if ($index_compact && $line =~ /^\\indexsetup\{/) {
        my ($setup, $rest) = $line =~ /^(\\indexsetup\{.*?\}%?)(.*)$/s;

        $setup //= $line;
        $rest //= '';

        $setup =~ s/level=\\relax/level=\\section*/;

        if ($setup !~ /noclearpage/) {
            $setup =~ s/\}%\s*\z/,noclearpage}%/
                or $setup =~ s/\}\s*\z/,noclearpage}/;
        }

        print $setup;
        print "\n" if $rest ne '' && $setup !~ /\n\z/;
        print $rest if $rest ne '';
        next;
    }

    if ($index_compact && $line =~ /^\\makeindex\[/ &&
        $line =~ /,title=\]/) {
        if ($line =~ /name=([A-Za-z]+)/) {
            my $title = $index_titles{$1};
            $line =~ s/title=\]/title=$title\]/ if defined $title;
        }

        print $line;
        next;
    }

    if ($line =~ /\\chaptertitle/) {
        $line =~ s/\[\\chaptername/[\\NioriHeadingFont\\chaptername/;
        $line =~ s/\{\\chaptername/{\\NioriHeadingFont\\chaptername/;
        print $line;
        next;
    }

    if ($line =~ /\{\\huge \\bfseries /) {
        $line =~ s/\{\\huge \\bfseries /\{\\NioriHeadingFont\\huge \\bfseries /;
        print $line;
        next;
    }

    if (index($line, '\\usepackage') >= 0 &&
        index($line, '[hidelinks]') >= 0 &&
        index($line, '{hyperref}') >= 0) {
        $line =~ s/\[hidelinks\]//;
        print $line;
        next;
    }

    if ($line =~ /^\\usepackage(?:\[[^\]]*\])?\{(?:inputenc|fontenc)\}/) {
        print "% stripped for fontspec: $line";
        next;
    }

    if ($line =~ /^\\begin\{tabular\}\{m\{/) {
        $line = fix_multitable($line);
        $in_multitable = 1;
        print $line;
        next;
    }

    if ($in_multitable) {
        print style_header_row($line);
        $in_multitable = 0;
        next;
    }

    if ($line =~ /^\\begin\{tabularx\}/) {
        $in_tabularx = 1;
        print $line;
        next;
    }

    if ($line =~ /^\\end\{tabularx\}/) {
        $in_tabularx = 0;
        print $line;
        next;
    }

    if (!$in_tabularx && index($line, '\\index[') != 0) {
        $line = break_long_identifier($line);
    }

    print $line;
}

die 'ERROR: no \documentclass line found; typography block was not injected' . "\n"
    unless $done;
